#include <iostream>
using namespace std;

int RakamToplami(int n)
{
    if (n < 10)
    {
        return n;
    }
    return n % 10 + RakamToplami(n / 10);
}
int main()
{
    int a[5] = {90, 19, 305, 88, 109};
    int adet = 0;
    for (int i = 0; i < 5; i++)
    {
        if (RakamToplami(a[i]) >= 10)
        {
            cout << a[i] << " ";
            adet++;
        }
    }
    cout << endl << adet;
    return 0;
}
