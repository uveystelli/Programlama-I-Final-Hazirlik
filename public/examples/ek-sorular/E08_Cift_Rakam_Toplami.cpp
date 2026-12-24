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
    int a[4] = {12, 7, 20, 4};
    int adet = 0;
    for (int i = 0; i < 4; i++)
    {
        if (RakamToplami(a[i]) % 2 == 0)
        {
            cout << a[i] << " ";
            adet++;
        }
    }
    cout << adet;
    return 0;
}
