#include <iostream>
using namespace std;

int AsalMi(int n)
{
    int adet = 0;
    for (int i = 1; i <= n; i++)
    {
        if (n % i == 0)
        {
            adet++;
        }
    }
    if (adet == 2)
    {
        return 1;
    }
    return 0;
}

int Toplam(int n)
{
    if (n == 0)
    {
        return 0;
    }
    return n + Toplam(n - 1);
}

int main()
{
    int d[5] = {4, 7, 9, 11, 13};
    int puan = 0;
    for (int i = 0; i < 5; i++)
    {
        if (AsalMi(d[i]) == 1)
        {
            cout << d[i] << " ";
            puan = puan + Toplam(i + 1);
        }
    }
    cout << endl;
    cout << puan << endl;
    return 0;
}
